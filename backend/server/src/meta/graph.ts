import axios from "axios";
import { env } from "../env.js";

const GRAPH = "https://graph.facebook.com/v20.0";

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in?: number;
};

export async function exchangeCodeForToken(code: string): Promise<TokenResponse> {
  const { data } = await axios.get<TokenResponse>(`${GRAPH}/oauth/access_token`, {
    params: {
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      redirect_uri: env.META_REDIRECT_URI,
      code,
    },
  });
  return data;
}

export async function debugToken(inputToken: string) {
  const { data } = await axios.get(`${GRAPH}/debug_token`, {
    params: {
      input_token: inputToken,
      access_token: `${env.META_APP_ID}|${env.META_APP_SECRET}`,
    },
  });
  return data;
}

export type InstagramBusinessAccount = {
  id: string;
  username?: string;
};

export type FBPage = {
  id: string;
  name: string;
  access_token?: string;
  instagram_business_account?: InstagramBusinessAccount | null;
};

/**
 * listUserPages
 * mode:
 * - "facebook": نجيب صفحات + access_token
 * - "instagram": نجيب صفحات + access_token + instagram_business_account{id,username}
 *
 * (ملاحظة: IG business مربوط بصفحة FB، لذلك نرجع صفحات وفيها IG إن وجد)
 */
export async function listUserPages(
  userAccessToken: string,
  mode: "facebook" | "instagram" = "facebook"
): Promise<FBPage[]> {
  const fields =
    mode === "instagram"
      ? "id,name,access_token,instagram_business_account{id,username}"
      : "id,name,access_token";

  const { data } = await axios.get(`${GRAPH}/me/accounts`, {
    params: {
      access_token: userAccessToken,
      fields,
    },
  });

  const pages = (data?.data || []) as any[];
  return pages.map((p) => ({
  id: String(p.id),
  name: String(p.name),
  access_token: p.access_token,
  instagram_business_account: p.instagram_business_account
    ? {
        id: String(p.instagram_business_account.id),
        ...(p.instagram_business_account.username
          ? { username: String(p.instagram_business_account.username) }
          : {}),
      }
    : null,
}));

}

export async function subscribeAppToPage(pageId: string, pageAccessToken: string) {
  const { data } = await axios.post(`${GRAPH}/${pageId}/subscribed_apps`, null, {
    params: { access_token: pageAccessToken },
  });
  return data;
}
