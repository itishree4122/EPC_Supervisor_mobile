import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

export const getLabourResources = async () => {
  try {
    const token = await getAccessToken();

    const response = await axios.get(
      `${BASE_URL}construction/labour-resource/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log("❌ Error fetching labour resources:", error.response?.data || error);
    throw error;
  }
};
