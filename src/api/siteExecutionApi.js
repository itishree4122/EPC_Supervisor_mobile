import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

// ✅ GET all site execution records
export const getSiteExecution = async () => {
  try {
    const token = await getAccessToken();

    const response = await axios.get(
      `${BASE_URL}construction/site-execution/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.log(
      "❌ Error fetching site execution data:",
      error.response?.data || error
    );
    throw error;
  }
};

// ✅ POST create new site execution record (with multipart/form-data support)
export const createSiteExecution = async (formData) => {
  try {
    const token = await getAccessToken();

    const response = await axios.post(
      `${BASE_URL}construction/site-execution/`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data;

  } catch (error) {
    console.log(
      "❌ Error creating site execution record:",
      error.response?.data || error
    );
    throw error;
  }
};