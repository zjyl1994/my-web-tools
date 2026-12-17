import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import site from './site.config.ts';
import { siteBranding, siteIconPaths } from './build/site-branding.ts';

type BundleChunk = {
    type: string;
    fileName: string;
    isEntry?: boolean;
    isDynamicEntry?: boolean;
    imports?: string[];
    viteMetadata?: { importedCss?: Iterable<string> };
};

const initialChunkFiles = new Set<string>();

const getNodeModulePackageName = (id: string) => {
    const normalizedId = id.split(path.sep).join('/');
    const nodeModulesMarker = '/node_modules/';
    const nodeModulesIndex = normalizedId.lastIndexOf(nodeModulesMarker);

    if (nodeModulesIndex === -1) {
        return null;
    }

    const packagePath = normalizedId.slice(nodeModulesIndex + nodeModulesMarker.length);
    const parts = packagePath.split('/');

    if (parts[0]?.startsWith('@') && parts.length >= 2) {
        return `${parts[0]}/${parts[1]}`;
    }

    return parts[0] ?? null;
};

const trackInitialChunks = () => ({
    name: 'track-initial-chunks',
    generateBundle(_: unknown, bundle: Record<string, BundleChunk>) {
        initialChunkFiles.clear();

        const chunks = new Map<string, BundleChunk>();
        for (const output of Object.values(bundle)) {
            if (output.type === 'chunk') {
                chunks.set(output.fileName, output);
            }
        }

        const queue = [...chunks.values()]
            .filter((chunk) => chunk.isEntry && !chunk.isDynamicEntry)
            .map((chunk) => chunk.fileName);
        const visited = new Set<string>();

        while (queue.length > 0) {
            const fileName = queue.pop()!;
            if (visited.has(fileName)) {
                continue;
            }
            visited.add(fileName);
            const chunk = chunks.get(fileName);
            if (!chunk) {
                continue;
            }

            initialChunkFiles.add(fileName);
            for (const cssFile of chunk.viteMetadata?.importedCss ?? []) {
                initialChunkFiles.add(cssFile);
            }
            for (const imported of chunk.imports ?? []) {
                queue.push(imported);
            }
        }
    },
});

// https://vitejs.dev/config/
export default defineConfig({
    base: '/',
    resolve: {
        alias: {
            '@': '/src',
        },
    },
    define: {
        __BUILD_TIMESTAMP__: new Date().getTime(),
        __SITE__: JSON.stringify({ name: site.name, shortName: site.shortName, description: site.description, icon: siteIconPaths.app192 }),
    },
    plugins: [
        siteBranding(site),
        trackInitialChunks(),
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: {
                name: site.name,
                short_name: site.shortName,
                description: site.description,
                theme_color: 'rgb(248, 249, 250)',
                background_color: 'white',
                lang: 'zh-CN',
                start_url: '/',
                dir: 'ltr',
                display: 'standalone',
                icons: [
                    {
                        src: siteIconPaths.app192,
                        sizes: '192x192',
                        type: 'image/png'
                    },
                    {
                        src: siteIconPaths.app512,
                        sizes: '512x512',
                        type: 'image/png'
                    }
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
                manifestTransforms: [
                    async (entries) => ({
                        manifest: entries.filter((entry) => (
                            !entry.url.startsWith('assets/') || initialChunkFiles.has(entry.url)
                        )),
                        warnings: [],
                    }),
                ],
                runtimeCaching: [
                    {
                        urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'lazy-assets',
                            cacheableResponse: { statuses: [0, 200] },
                            expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 },
                        },
                    },
                ],
                navigateFallbackDenylist: [/^\/assets\//, /\/[^/?]+\.(js|css|wasm)$/],
            },
        }),
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id: string) {
                    if (!id.includes('node_modules')) {
                        return;
                    }

                    const packageName = getNodeModulePackageName(id);
                    if (!packageName) {
                        return;
                    }

                    if (packageName === '@codemirror/view' || packageName === '@codemirror/state' || packageName === 'style-mod' || packageName === 'w3c-keyname' || packageName === 'crelt') {
                        return 'vendor-codemirror-core';
                    }
                    if (packageName === '@codemirror/language' || packageName === '@lezer/common' || packageName === '@lezer/highlight' || packageName === '@lezer/lr') {
                        return 'vendor-codemirror-language';
                    }
                    if (packageName === '@codemirror/commands' || packageName === '@codemirror/merge') {
                        return 'vendor-codemirror-merge';
                    }
                    if (packageName === 'sql-formatter') {
                        return 'vendor-sqlfmt';
                    }
                    if (packageName === 'qrcode') {
                        return 'vendor-qrcode';
                    }
                    if (
                        packageName === 'react' ||
                        packageName === 'react-dom' ||
                        packageName === 'scheduler' ||
                        packageName === 'react-router' ||
                        packageName === 'react-router-dom' ||
                        packageName === 'react-toastify'
                    ) {
                        return 'vendor-react';
                    }
                },
            },
        },
    },
})
