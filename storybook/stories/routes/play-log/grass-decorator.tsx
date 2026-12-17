import type { Decorator } from "@storybook/react";
import { css } from "../../../styled-system/css";

/** グラフのカードと同じ地と幅で表示する */
export const withGrassCard: Decorator = (Story) => (
    <div
        className={css({
            maxWidth: "354px",
            margin: "6",
            padding: "4",
            display: "flex",
            flexDirection: "column",
            gap: "2",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            color: "colorPalette.fg",
            textStyle: "body",
        })}
    >
        <Story />
    </div>
);
