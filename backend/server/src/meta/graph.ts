import axios from "axios";
import { env } from "../env.js";

const GRAPH = "https://graph.facebook.com/v20.0";

/** Exchange OAuth code -> user access token */
export async function exchangeCodeForToken(code: string) {
  const { data } = await axios.get(`${GRAPH}/oauth/access_token`, {
    params: {
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      redirect_uri: env.META_REDIRECT_URI,
      code,
    },
  });
  return data as { access_token: string; token_type?: string; expires_in?: number };
}

/** Debug token to validate + extract user_id */
export async function debugToken(inputToken: string) {
  // app access token: app_id|app_secret
  const appAccessToken = `${env.META_APP_ID}|${env.META_APP_SECRET}`;

  const { data } = await axios.get(`${GRAPH}/debug_token`, {
    params: {
      input_token: inputToken,
      access_token: appAccessToken,
    },
  });

  return data;
}

type ListPagesMode = "facebook" | "instagram";

export type MetaPage = {
  id: string;
  name: string;
  access_token?: string;
  instagram_business_account?: {
    id: string;
    username?: string;
  };
};

/** List pages the user manages (and IG business account if present) */
export async function listUserPages(userAccessToken: string, mode: ListPagesMode) {
  // For IG flow you still start from /me/accounts to get pages + ig business account
  const fields =
    mode === "instagram"
      ? "id,name,access_token,instagram_business_account{id,username}"
      : "id,name,access_token";

  const { data } = await axios.get(`${GRAPH}/me/accounts`, {
    params: {
      access_token: userAccessToken,
      fields,
      limit: 200,
    },
  });

  return (data?.data ?? []) as MetaPage[];
}

/** Subscribe your app to a Page's webhooks */
export async function subscribeAppToPage(pageId: string, pageAccessToken: string) {
  // Subscribe to page webhooks. "subscribed_fields" can be added if you want specific events.
  const { data } = await axios.post(
    `${GRAPH}/${pageId}/subscribed_apps`,
    null,
    { params: { access_token: pageAccessToken } }
  );

  return data;
}

/* existing function */
export async function getSenderProfile(
  senderId: string,
  pageAccessToken: string
): Promise<{ name: string | null; profile_pic: string | null }> {
  try {
    const response = await axios.get(`${GRAPH}/${senderId}`, {
      params: {
        fields:
          "name,first_name,last_name,username,profile_pic,picture{url},picture.type(large)",
        access_token: pageAccessToken,
      },
    });

    const data: any = response.data ?? {};

    const composedName =
      (typeof data.name === "string" && data.name.trim()) ||
      (typeof data.username === "string" && data.username.trim()) ||
      [data.first_name, data.last_name].filter(Boolean).join(" ").trim() ||
      null;

    let profilePic: string | null = null;

    if (typeof data.profile_pic === "string" && data.profile_pic.trim()) {
      profilePic = data.profile_pic.trim();
    } else if (
      typeof data.picture?.data?.url === "string" &&
      data.picture.data.url.trim()
    ) {
      profilePic = data.picture.data.url.trim();
    } else if (typeof data.picture?.url === "string" && data.picture.url.trim()) {
      profilePic = data.picture.url.trim();
    }

    return { name: composedName, profile_pic: profilePic };
  } catch (error: any) {
    console.error("Graph profile fetch failed:", error?.response?.data || error);
    return { name: null, profile_pic: null };
  }
}
