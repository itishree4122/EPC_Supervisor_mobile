import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

export const getMilestones = async () => {
  try {
    const token = await getAccessToken();

    const response = await axios.get(
      `${BASE_URL}construction/milestone/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log("❌ Error fetching milestones:", error.response?.data || error);
    throw error;
  }
};
