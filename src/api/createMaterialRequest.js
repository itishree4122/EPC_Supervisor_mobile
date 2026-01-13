import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

export const createMaterialRequest = async (payload) => {
  try {
    const token = await getAccessToken();

    const response = await axios.post(
      `${BASE_URL}procurement/material/`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log(
      "❌ Error creating material request:",
      error.response?.data || error
    );
    throw error;
  }
};
