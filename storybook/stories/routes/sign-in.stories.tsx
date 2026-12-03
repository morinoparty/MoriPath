import type { Meta, StoryObj } from "@storybook/react";
import { Route } from "@/routes/_nofooter/auth/sign-in";

// ルートのコンポーネントをそのまま描く
const SignInPage = Route.options.component as React.FC;

const meta = {
    title: "Auth/SignIn",
    component: SignInPage,
    parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SignInPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
