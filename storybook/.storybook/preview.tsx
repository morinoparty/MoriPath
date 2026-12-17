import "@/style/app.css";
import type { Decorator, Preview } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect } from "react";
import { themes } from "storybook/theming";
import { AppToaster } from "@/components/toaster";
import { PaletteProvider } from "@/components/ui/palette";
import { css } from "../styled-system/css";
import { registerAPCACheck } from "./a11y";
import { withDummyRouter } from "./dummy-router";

const apca = registerAPCACheck("silver");

// 部品の中で useQuery を使うもの (PlayerDrawer など) のために、アプリと同じく QueryClient を置く。
// Storybook ではサーバー関数に届かないため、再試行せずにすぐあきらめる
const storyQueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
});

const withTheme: Decorator = (Story, context) => {
    const colorMode = context.globals.colorMode || "light";
    const palette = context.globals.palette || "mori";
    useEffect(() => {
        const root = document.documentElement;

        if (colorMode === "dark") {
            root.classList.add("dark");
            root.setAttribute("data-theme", "dark");
        } else {
            root.classList.remove("dark");
            root.setAttribute("data-theme", "light");
        }

        root.setAttribute("data-color-palette", palette);
    }, [colorMode, palette]);

    return <Story />;
};

export const parameters = {
    screenshot: {
        provider: {
            name: "storycap",
        },
    },
};

const preview: Preview = {
    globalTypes: {
        colorMode: {
            description: "Color mode",
            defaultValue: "light",
            toolbar: {
                title: "Color Mode",
                icon: "circlehollow",
                items: [
                    { value: "light", icon: "sun", title: "Light" },
                    { value: "dark", icon: "moon", title: "Dark" },
                ],
            },
        },
        palette: {
            description: "Color palette",
            defaultValue: "mori",
            toolbar: {
                title: "Palette",
                icon: "paintbrush",
                items: [
                    { value: "mori", title: "Mori" },
                    { value: "umi", title: "Umi" },
                ],
            },
        },
    },
    parameters: {
        docs: {
            theme: themes.dark,
        },
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/,
            },
        },
        a11y: {
            test: "error",
            context: "body",
            config: {
                checks: [...apca.checks],
                rules: [
                    {
                        id: "autocomplete-valid",
                        selector: '*:not([autocomplete="nope"])',
                    },
                    {
                        id: "image-alt",
                        enabled: false,
                    },
                    {
                        id: "color-contrast",
                        enabled: false,
                    },
                    {
                        id: "color-contrast-enhanced",
                        enabled: false,
                    },
                    ...apca.rules,
                ],
            },
            options: {},
        },
    },
    decorators: [
        withTheme,
        (Story, context) => {
            const colorMode = context.globals.colorMode || "light";
            // パレットは withTheme が設定する data-color-palette 属性で切り替わる
            return (
                <PaletteProvider>
                    <ThemeProvider forcedTheme={colorMode} enableSystem={false}>
                        <QueryClientProvider client={storyQueryClient}>
                            <div className={css({ bg: "bg" })}>
                                <Story />
                            </div>
                        </QueryClientProvider>
                        {/* アプリの Provider と同じく、toast を出す場所を 1 つ置く */}
                        <AppToaster />
                    </ThemeProvider>
                </PaletteProvider>
            );
        },
        withDummyRouter("/"),
    ],
};

export default preview;
