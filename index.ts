import process from 'node:process';

type Task = {
   name: string;
   command: string[];
   cwd: string;
   color: string;
};

type BunSubprocess = ReturnType<typeof Bun.spawn>;

const RESET = '\u001B[0m';

const tasks: Task[] = [
   {
      name: 'server',
      command: ['bun', 'run', 'dev'],
      cwd: 'packages/server',
      color: '\u001B[32m',
   },
   {
      name: 'client',
      command: ['bun', 'run', 'dev'],
      cwd: 'packages/client',
      color: '\u001B[33m',
   },
];

async function forwardLogs(
   stream: ReadableStream<Uint8Array>,
   task: Task,
   target: NodeJS.WriteStream
) {
   const decoder = new TextDecoder();
   let pending = '';

   function writeLine(line: string) {
      target.write(
         `${task.color}[${task.name}]${RESET} ${line.replace(/\r$/, '')}\n`
      );
   }

   function drainLines(text: string) {
      pending += text;
      let newlineIndex: number;
      while ((newlineIndex = pending.indexOf('\n')) !== -1) {
         writeLine(pending.slice(0, newlineIndex));
         pending = pending.slice(newlineIndex + 1);
      }
   }

   for await (const chunk of stream) {
      drainLines(decoder.decode(chunk, { stream: true }));
   }

   drainLines(decoder.decode());
   if (pending) {
      writeLine(pending);
   }
}

type RunningTask = {
   task: Task;
   process: BunSubprocess;
   logs: Promise<void>[];
};

const running: RunningTask[] = tasks.map((task) => {
   const proc = Bun.spawn(task.command, {
      cwd: task.cwd,
      stdin: 'inherit',
      stdout: 'pipe',
      stderr: 'pipe',
   });

   const logs = [
      { name: 'stdout', stream: proc.stdout, target: process.stdout },
      { name: 'stderr', stream: proc.stderr, target: process.stderr },
   ].map(({ name, stream, target }) =>
      forwardLogs(stream, task, target).catch((error) => {
         process.stderr.write(
            `${task.color}[${task.name}]${RESET} Failed to read ${name}: ${error instanceof Error ? error.message : String(error)}\n`
         );
      })
   );

   return { task, process: proc, logs };
});

let shuttingDown = false;

function shutdown(code: number) {
   if (shuttingDown) {
      return;
   }

   shuttingDown = true;

   for (const { process: proc, task } of running) {
      if (proc.killed) {
         continue;
      }

      try {
         proc.kill();
      } catch (error) {
         process.stderr.write(
            `${task.color}[${task.name}]${RESET} Failed to terminate process: ${error instanceof Error ? error.message : String(error)}\n`
         );
      }
   }

   process.exitCode = code;
}

process.on('SIGINT', () => {
   shutdown(0);
});

process.on('SIGTERM', () => {
   shutdown(0);
});

const exitPromises = running.map(({ task, process: proc }) =>
   proc.exited.then((code: number) => ({ task, code }))
);

const firstExit = await Promise.race(exitPromises);

if (firstExit.code !== 0) {
   process.stderr.write(
      `${firstExit.task.color}[${firstExit.task.name}]${RESET} exited with code ${firstExit.code}\n`
   );
}

shutdown(firstExit.code ?? 0);

await Promise.all(exitPromises);
await Promise.all(running.flatMap(({ logs }) => logs));
