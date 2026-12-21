/** 画像の幅と高さ (px) */
export interface ImageSize {
    width: number;
    height: number;
}

/** AVIF (ISOBMFF) の箱 1 つ。start から end までが中身 */
interface Box {
    type: string;
    start: number;
    end: number;
}

// 箱の種類とブランドは ASCII 4 文字
const readFourCc = (view: DataView, offset: number): string =>
    String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3),
    );

/** start から end までに並ぶ箱を読む。大きさが範囲に収まらない箱があれば、壊れているとみなして空にする */
const readBoxes = (view: DataView, start: number, end: number): Box[] => {
    const boxes: Box[] = [];
    let offset = start;
    while (offset < end) {
        const rest = end - offset;
        if (rest < 8) {
            return [];
        }
        let size = view.getUint32(offset);
        let headerSize = 8;
        if (size === 0) {
            // 0 は「残り全部」
            size = rest;
        } else if (size === 1) {
            // 1 は、続く 8 byte に本当の大きさがある。上位 4 byte を使う大きさは受け付ける上限を必ず超える
            if (rest < 16 || view.getUint32(offset + 8) !== 0) {
                return [];
            }
            size = view.getUint32(offset + 12);
            headerSize = 16;
        }
        // headerSize 以上なので、必ず先へ進む
        if (size < headerSize || size > rest) {
            return [];
        }
        boxes.push({
            type: readFourCc(view, offset + 4),
            start: offset + headerSize,
            end: offset + size,
        });
        offset += size;
    }
    return boxes;
};

/** ftyp のブランド (major と compatible) に avif があるか */
const hasAvifBrand = (view: DataView, ftyp: Box): boolean => {
    for (let offset = ftyp.start; offset + 4 <= ftyp.end; offset += 4) {
        // major の次の 4 byte は minor version なので、ブランドとして読まない
        const isMinorVersion = offset === ftyp.start + 4;
        if (!isMinorVersion && readFourCc(view, offset) === "avif") {
            return true;
        }
    }
    return false;
};

/**
 * AVIF のファイルから幅と高さを読む。AVIF でないか、壊れていれば null。
 * 大きさは meta > iprp > ipco > ispe にある。画素は復号しないので、画像として開けるかまでは確かめない
 */
export const readAvifSize = (bytes: Uint8Array): ImageSize | null => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const topLevel = readBoxes(view, 0, view.byteLength);
    const ftyp = topLevel[0];
    if (ftyp?.type !== "ftyp" || !hasAvifBrand(view, ftyp)) {
        return null;
    }
    const childrenOf = (
        parents: Box[],
        type: string,
        skippedBytes = 0,
    ): Box[] => {
        const parent = parents.find((box) => box.type === type);
        return parent
            ? readBoxes(view, parent.start + skippedBytes, parent.end)
            : [];
    };
    // meta は中身の前に version と flags (4 byte) がある
    const properties = childrenOf(
        childrenOf(childrenOf(topLevel, "meta", 4), "iprp"),
        "ipco",
    );
    // ispe も version と flags のあとに幅と高さが並ぶ
    const sizes = properties
        .filter((box) => box.type === "ispe" && box.end - box.start >= 12)
        .map((box) => ({
            width: view.getUint32(box.start + 4),
            height: view.getUint32(box.start + 8),
        }));
    const [first] = sizes;
    // 大きさの違う画像が入っていると、どれが表示されるか決められないため受け付けない
    const isConsistent = sizes.every(
        (size) => size.width === first.width && size.height === first.height,
    );
    return first && isConsistent ? first : null;
};
