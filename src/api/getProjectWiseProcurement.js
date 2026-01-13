import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

export const getProjectWiseProcurement = async () => {
  try {
    const token = await getAccessToken();

    const response = await axios.get(
      `${BASE_URL}procurement/material-procurement/project-wise/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.log(
      "❌ Error fetching project-wise procurement:",
      error.response?.data || error
    );
    throw error;
  }
};
