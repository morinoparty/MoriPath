import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { BlurhashImage } from "@/routes/_signed_in/moristagram/-components/blurhash-image";
import { feedImageAspectOf } from "@/routes/_signed_in/moristagram/-functions/image-aspect";
import {
    CropEditor,
    type CropEditorProps,
} from "@/routes/_signed_in/moristagram/post/-components/crop-editor";
import { css } from "../../../styled-system/css";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

// 横長の写真。格子模様で、動かしたり拡大したりしたのが分かるようにする
const gridImage = (width: number, height: number) =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><pattern id="p" width="120" height="120" patternUnits="userSpaceOnUse"><path fill="#9fd3ff" d="M0 0h120v120H0z"/><path fill="#3d6b4f" d="M0 0h60v60H0zM60 60h60v60H60z"/></pattern></defs><path fill="url(#p)" d="M0 0h${width}v${height}H0z"/><circle cx="${width / 2}" cy="${height / 2}" r="${height / 6}" fill="#f6a96b"/></svg>`,
    )}`;

const fullHd = {
    src: gridImage(1920, 1080),
    width: 1920,
    height: 1080,
    placeholderUrl: null,
};

/** 切り抜いた範囲を下に出し、もう一度開けるようにする */
const InteractiveCropEditor = (props: CropEditorProps) => {
    const [open, setOpen] = useState(props.open);
    const [crop, setCrop] = useState(props.crop);
    return (
        <div
            className={css({
                display: "flex",
                flexDirection: "column",
                gap: "3",
            })}
        >
            <button type="button" onClick={() => setOpen(true)}>
                切り抜き画面を開く
            </button>
            <BlurhashImage
                src={props.image.src}
                width={props.image.width}
                height={props.image.height}
                placeholderUrl={props.image.placeholderUrl}
                alt=""
                aspectRatio={feedImageAspectOf({ ...props.image, crop })}
                crop={crop}
            />
            <code>{JSON.stringify(crop)}</code>
            <CropEditor
                {...props}
                open={open}
                crop={crop}
                onApply={(next) => {
                    setCrop(next);
                    setOpen(false);
                }}
                onClose={() => setOpen(false)}
            />
        </div>
    );
};

const meta: Meta<typeof CropEditor> = {
    title: "Moristagram/CropEditor",
    component: CropEditor,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    render: (args) => <InteractiveCropEditor {...args} />,
    args: {
        open: true,
        image: fullHd,
        crop: null,
        onApply: noop,
        onClose: noop,
    },
};

export default meta;

type Story = StoryObj<typeof CropEditor>;

// 切り抜いていない写真を開いたとき。元の比率 (16:9) で全体を選んでいる
export const Initial: Story = {};

// 4:5 に切り抜いた写真を開き直したとき。前の範囲から始める
export const Reopen4x5: Story = {
    args: { crop: { x: 528, y: 0, width: 864, height: 1080 } },
};

// 1280×720 の写真。拡大できず、縦長の比率 (短い辺が 720px に届かない) は選べない
export const SmallSource: Story = {
    args: {
        image: {
            ...fullHd,
            src: gridImage(1280, 720),
            width: 1280,
            height: 720,
        },
    },
};

// 縦長の写真。16:9 は選べず、選べる最初の比率から始める
export const Portrait: Story = {
    args: {
        image: {
            ...fullHd,
            src: gridImage(1080, 1920),
            width: 1080,
            height: 1920,
        },
    },
};
