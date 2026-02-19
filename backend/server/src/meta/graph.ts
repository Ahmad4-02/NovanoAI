import axios from "axios";

const GRAPH = "https://graph.facebook.com/v20.0";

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

    // ===== NAME =====
    const composedName =
      (typeof data.name === "string" && data.name.trim()) ||
      (typeof data.username === "string" && data.username.trim()) ||
      [data.first_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      null;

    // ===== PROFILE PIC =====
    let profilePic: string | null = null;

    if (typeof data.profile_pic === "string" && data.profile_pic.trim()) {
      profilePic = data.profile_pic.trim();
    } else if (
      typeof data.picture?.data?.url === "string" &&
      data.picture.data.url.trim()
    ) {
      profilePic = data.picture.data.url.trim();
    } else if (
      typeof data.picture?.url === "string" &&
      data.picture.url.trim()
    ) {
      profilePic = data.picture.url.trim();
    }

    return {
      name: composedName,
      profile_pic: profilePic,
    };
  } catch (error: any) {
    console.error("Graph profile fetch failed:", error?.response?.data || error);
    return { name: null, profile_pic: null };
  }
}
