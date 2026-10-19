import { fileURLToPath, URL } from 'node:url';

import { defineConfig, type Plugin } from 'vite';
import plugin from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import child_process from 'child_process';
import { env } from 'process';

const baseFolder =
    env.APPDATA !== undefined && env.APPDATA !== ''
        ? `${env.APPDATA}/ASP.NET/https`
        : `${env.HOME}/.aspnet/https`;

const certificateName = "fliq.client";
const certFilePath = path.join(baseFolder, `${certificateName}.pem`);
const keyFilePath = path.join(baseFolder, `${certificateName}.key`);

if (!fs.existsSync(baseFolder)) {
    fs.mkdirSync(baseFolder, { recursive: true });
}

if (!fs.existsSync(certFilePath) || !fs.existsSync(keyFilePath)) {
    if (0 !== child_process.spawnSync('dotnet', [
        'dev-certs',
        'https',
        '--export-path',
        certFilePath,
        '--format',
        'Pem',
        '--no-password',
    ], { stdio: 'inherit', }).status) {
        throw new Error("Could not create certificate.");
    }
}

const target = env.ASPNETCORE_HTTPS_PORT ? `https://localhost:${env.ASPNETCORE_HTTPS_PORT}` :
    env.ASPNETCORE_URLS ? env.ASPNETCORE_URLS.split(';')[0] : 'https://localhost:7111';

const COMPACT_SUFFIX = '?compact';

/**
 * Słownik: `import words from './words.csv?compact'` daje zwarty tekst „rank,level,en,pos,pl_all” na linię.
 * words.csv zostaje źródłem do edycji, a do bundla nie trafiają powtórzenia (id = rank, pl_main = pierwsze z pl_all)
 * — o ~25% mniej do pobrania. Przy okazji błąd w CSV wychodzi już przy budowaniu, a nie w przeglądarce.
 */
function compactWordsCsv(): Plugin {
    return {
        name: 'fliq-compact-words-csv',
        enforce: 'pre',
        load(id) {
            if (!id.endsWith(`.csv${COMPACT_SUFFIX}`)) return null;
            const file = id.slice(0, -COMPACT_SUFFIX.length);
            this.addWatchFile(file);
            const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim() !== '');
            // Pierwsza linia to nagłówek: id,rank,level,en,pos,pl_main,pl_all
            const compact = lines.slice(1).map((line, i) => {
                const fields = line.split(',');
                const [wordId, rank, level, en, pos, plMain, plAll] = fields;
                if (fields.length !== 7 || wordId !== rank || !plAll || plAll.split('|')[0] !== plMain) {
                    throw new Error(`${path.basename(file)}: wiersz ${i + 2} nie pasuje do formatu: „${line}”`);
                }
                return [rank, level, en, pos, plAll].join(',');
            });
            return `export default ${JSON.stringify(compact.join('\n'))};`;
        },
    };
}

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [compactWordsCsv(), plugin()],
    build: {
        rolldownOptions: {
            output: {
                codeSplitting: {
                    // Biblioteki zmieniają się rzadziej niż aplikacja — osobny plik zostaje w cache przeglądarki po aktualizacjach
                    groups: [{ name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ }],
                },
            },
        },
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    server: {
        proxy: {
            '^/weatherforecast': {
                target,
                secure: false
            },
            // Logowanie przez Google (Fliq.Server/Controllers/AuthController.cs) — ten sam adres co aplikacja,
            // więc ciasteczko sesji jest „własne” (SameSite=Strict) i działa przekierowanie z Google
            '^/api': {
                target,
                secure: false
            }
        },
        port: parseInt(env.DEV_SERVER_PORT || '2360'),
        https: {
            key: fs.readFileSync(keyFilePath),
            cert: fs.readFileSync(certFilePath),
        }
    }
})
