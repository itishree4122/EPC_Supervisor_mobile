import axios from "axios";
import { BASE_URL, API } from "../config/api";
import { saveToken, saveUser } from "../utils/token";

export const loginUser = async (mobile_number, password) => {
  try {
    const response = await axios.post(
      `${BASE_URL}${API.LOGIN}`,
      { mobile_number, password },
      { timeout: 10000 }
    );

    console.log("📥 API SUCCESS RESPONSE:", response.data);

    // Save tokens
    if (response.data.Token) {
      await saveToken(response.data.Token);
    }

    // Save logged in user data
    if (response.data.user) {
      await saveUser(response.data.user);
    }

    return response.data;

  } catch (error) {
    console.log("🔥 API ERROR:", error);

    if (error.response) {
      console.log("🔥 SERVER SENT ERROR:", error.response.data);
      throw error.response.data;
    }

    throw { message: "Network error: Could not reach server" };
  }
};
