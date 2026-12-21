import { formatPostedAt, postedAtIso } from "../../-functions/format-posted-at";

export interface PostedAtProps {
    /** 時刻 (UNIX 秒) */
    postedAt: number;
    className?: string;
}

/** 投稿や撮影の時刻。見た目は「2026/12/21 18:30」、機械向けには ISO 8601 を添える */
export const PostedAt = ({ postedAt, className }: PostedAtProps) => (
    <time className={className} dateTime={postedAtIso(postedAt)}>
        {formatPostedAt(postedAt)}
    </time>
);
