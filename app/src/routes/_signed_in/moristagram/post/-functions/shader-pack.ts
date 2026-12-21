import type { PostRow } from "../../../../../lib/moristagram/post-row";

/** 載せられるシェーダーの名前。使っていないか、名前が分からなければ null */
export const shaderPackOf = (
    post: Pick<PostRow, "shader_state" | "shader_pack">,
): string | null =>
    post.shader_state === "on" ? post.shader_pack || null : null;
