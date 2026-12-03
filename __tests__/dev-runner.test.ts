import { expect, test } from 'bun:test';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

test('dev runner preserves split UTF-8 and trailing output from a failing task', async () => {
   const fixture = await mkdtemp(join(tmpdir(), 'ninogpt-dev-'));

   try {
      await copyFile(
         new URL('../index.ts', import.meta.url),
         join(fixture, 'index.ts')
      );

      const fixtures = {
         server: `
            for (let attempt = 0; attempt < 100; attempt++) {
               if (await Bun.file('../../client-ready').exists()) break;
               await Bun.sleep(20);
            }

            process.stdout.write(Buffer.from([0xc3]));
            await Bun.sleep(100);
            process.stdout.write(Buffer.from([0xa5, 0x0d, 0x0a]));
            process.stdout.write('final line without newline');
            process.exitCode = 7;
         `,
         client: `
            const timeout = setTimeout(() => process.exit(0), 4000);
            process.on('SIGTERM', () => {
               clearTimeout(timeout);
               process.stdout.write('client stopped');
            });
            await Bun.write('../../client-ready', 'ready');
         `,
      };

      for (const [name, script] of Object.entries(fixtures)) {
         const workspace = join(fixture, 'packages', name);
         await mkdir(workspace, { recursive: true });
         await writeFile(
            join(workspace, 'package.json'),
            JSON.stringify({ scripts: { dev: 'bun run mock.ts' } })
         );
         await writeFile(join(workspace, 'mock.ts'), script);
      }

      const run = Bun.spawn([process.execPath, 'run', 'index.ts'], {
         cwd: fixture,
         env: {
            ...process.env,
            PATH: [dirname(process.execPath), process.env.PATH ?? ''].join(
               delimiter
            ),
         },
         stdout: 'pipe',
         stderr: 'pipe',
      });
      const [stdout, stderr, status] = await Promise.all([
         new Response(run.stdout).text(),
         new Response(run.stderr).text(),
         run.exited,
      ]);
      const removeColor = (value: string) => value.replace(/\u001b\[\d+m/g, '');

      expect(status).toBe(7);
      expect(removeColor(stdout)).toContain('[server] å\n');
      expect(removeColor(stdout)).toContain(
         '[server] final line without newline\n'
      );
      expect(stderr).not.toContain('Failed to terminate');
   } finally {
      await rm(fixture, { recursive: true, force: true });
   }
}, 7000);
