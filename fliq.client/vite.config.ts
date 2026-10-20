import { fileURLToPath, URL } from 'node:url';

import { defineConfig, type ServerOptions } from 'vite';
import plugin from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import child_process from 'child_process';
import { env } from 'process';
import { compactWordsCsv } from './build/compactWordsCsv.ts';
import { preloadAssets } from './build/preloadAssets.ts';
import { seoFiles } from './build/seoFiles.ts';

const target = env.ASPNETCORE_HTTPS_PORT ? `https://localhost:${env.ASPNETCORE_HTTPS_PORT}` :
    env.ASPNETCORE_URLS ? env.ASPNETCORE_URLS.split(';')[0] : 'https://localhost:7111';

/** Certyfikat deweloperski ASP.NET dla serwera Vite (HTTPS jak w Fliq.Server). Przy budowaniu niepotrzebny. */
function devCertificate(): ServerOptions['https'] {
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

    return {
        key: fs.readFileSync(keyFilePath),
        cert: fs.readFileSync(certFilePath),
    };
}

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
    plugins: [compactWordsCsv(), plugin(), preloadAssets(), seoFiles()],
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
            // Konto i postęp (Fliq.Server: /api/auth, /api/progress) — ten sam adres co aplikacja,
            // więc ciasteczko sesji jest „własne”, a Google wraca na /api/auth/google/callback przez to proxy
            '^/api': {
                target,
                secure: false
            }
        },
        port: parseInt(env.DEV_SERVER_PORT || '2360'),
        // Tylko dla `vite` (serwer deweloperski) — budowanie na serwerze CI nie potrzebuje certyfikatu ani dotnet
        https: command === 'serve' ? devCertificate() : undefined,
    }
}))
