// src/meta/graph.ts
import axios from "axios";
import { env } from "../env.js";

const GRAPH = "https://graph.facebook.com/v20.0";

export type ExchangeTokenResponse = {
  access_token: string;
  token_type?: string;
  expires_in?: number;
};

/** Exchange OAuth code -> short-lived user access token */
export async function exchangeCodeForToken(code: string): Promise<ExchangeTokenResponse> {
  const { data } = await axios.get(`${GRAPH}/oauth/access_token`, {
    params: {
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      redirect_uri: env.META_REDIRECT_URI,
      code,
    },
  });

  return data as ExchangeTokenResponse;
}

/** Exchange short-lived user token -> long-lived user token */
export async function exchangeForLongLivedUserToken(
  shortLivedToken: string
): Promise<ExchangeTokenResponse> {
  const { data } = await axios.get(`${GRAPH}/oauth/access_token`, {
    params: {
      grant_type: "fb_exchange_token",
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      fb_exchange_token: shortLivedToken,
    },
  });

  return data as ExchangeTokenResponse;
}

/** Debug token to validate + extract user_id + scopes */
export async function debugToken(inputToken: string) {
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

/** List pages the user manages */
export async function listUserPages(
  userAccessToken: string,
  mode: ListPagesMode
) {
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
  const { data } = await axios.post(`${GRAPH}/${pageId}/subscribed_apps`, null, {
    params: { access_token: pageAccessToken },
  });

  return data;
}

/** Fetch Instagram Business Account linked to a Facebook Page */
export async function getInstagramBusinessAccount(
  pageId: string,
  pageAccessToken: string
): Promise<{ id: string; username?: string; name?: string } | null> {
  const { data } = await axios.get(`${GRAPH}/${pageId}`, {
    params: {
      fields: "instagram_business_account{id,username,name}",
      access_token: pageAccessToken,
    },
  });

  return data?.instagram_business_account || null;
}