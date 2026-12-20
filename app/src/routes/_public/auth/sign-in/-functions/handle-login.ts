import { signInAction } from "../-api/sign-in-action";

/** サインインを始める。redirect には、サインイン後に戻るパスを渡す */
export async function handleLogin(redirect?: string) {
    const result = await signInAction({ data: { redirect } });
    if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
    }
}
