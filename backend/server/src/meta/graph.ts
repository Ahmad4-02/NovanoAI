import axios, { type AxiosResponse } from "axios";
import { env } from "../env.js";

const GRAPH = "https://graph.facebook.com/v20.0";

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in?: number;
};

export async function exchangeCodeForToken(code: string): Promise<TokenResponse> {
  const response: AxiosResponse<TokenResponse> = await axios.get<TokenResponse>(
    `${GRAPH}/oauth/access_token`,
    {
      params: {
        client_id: env.META_APP_ID,
        client_secret: env.META_APP_SECRET,
        redirect_uri: env.META_REDIRECT_URI,
        code,
      },
    }
  );

  const body: TokenResponse = response.data;
  return body;
}

export async function debugToken(inputToken: string): Promise<unknown> {
  const response: AxiosResponse<unknown> = await axios.get<unknown>(
    `${GRAPH}/debug_token`,
    {
      params: {
        input_token: inputToken,
        access_token: `${env.META_APP_ID}|${env.META_APP_SECRET}`,
      },
    }
  );

  return response.data;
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

type GraphAccountsResponse = {
  data: Array<{
    id: string;
    name: string;
    access_token?: string;
    instagram_business_account?: {
      id: string;
      username?: string;
    } | null;
  }>;
  paging?: {
    next?: string;
  };
};

export async function listUserPages(
  userAccessToken: string,
  mode: "facebook" | "instagram" = "facebook"
): Promise<FBPage[]> {
  const fields =
    mode === "instagram"
      ? "id,name,access_token,instagram_business_account{id,username}"
      : "id,name,access_token";

  const result: FBPage[] = [];

  let nextUrl: string | null = `${GRAPH}/me/accounts`;

  // أول طلب يحتاج params، بعد ذلك paging.next يحتويها كلها
  let params: Record<string, string> | null = {
    access_token: userAccessToken,
    fields,
  };

  while (nextUrl) {
    const response: AxiosResponse<GraphAccountsResponse> =
      await axios.get<GraphAccountsResponse>(nextUrl, { params });

    const body: GraphAccountsResponse = response.data;

    for (const p of body.data) {
      result.push({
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
      });
    }

    nextUrl = body.paging?.next ?? null;
    params = null;
  }

  return result;
}

/**
 * Tries to fetch a sender profile (name + avatar) using Graph API.
 *
 * Notes:
 * - Messenger PSID often supports: name, first_name, last_name, profile_pic
 * - Some objects may expose avatar as: picture{url} instead of profile_pic
 * - IG messaging may expose username rather than name depending on the ID/scope
 */
export async function getSenderProfile(
  senderId: string,
  pageAccessToken: string
): Promise<{ name: string | null; profile_pic: string | null }> {
  try {
    const response = await axios.get(`${GRAPH}/${senderId}`, {
      params: {
        // be permissive: different IDs return different subsets
        fields: "name,first_name,last_name,username,profile_pic,picture{url}",
        access_token: pageAccessToken,
      },
    });

    const data: any = response.data ?? {};

    const composedName =
      (typeof data.name === "string" && data.name.trim()) ||
      (typeof data.username === "string" && data.username.trim()) ||
      [data.first_name, data.last_name].filter(Boolean).join(" ").trim() ||
      null;

    const profilePic =
      (typeof data.profile_pic === "string" && data.profile_pic.trim()) ||
      (typeof data.picture?.data?.url === "string" && data.picture.data.url.trim()) ||
      null;

    return {
      name: composedName,
      profile_pic: profilePic,
    };
  } catch {
    // If Graph refuses (permissions / wrong ID type / token issues), don't crash callers.
    return { name: null, profile_pic: null };
  }
}

export async function subscribeAppToPage(
  pageId: string,
  pageAccessToken: string,
  subscribed_fields: string = "messages,messaging_postbacks"
): Promise<unknown> {
  const response: AxiosResponse<unknown> = await axios.post(
    `${GRAPH}/${pageId}/subscribed_apps`,
    null,
    { params: { access_token: pageAccessToken, subscribed_fields } }
  );

  return response.data;
}
