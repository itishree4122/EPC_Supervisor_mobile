import axios from "axios";
import { BASE_URL } from "../config/api";
import { getAccessToken } from "../utils/token";

export const getWorkOrders = async () => {
  try {
    const token = await getAccessToken();

    const response = await axios.get(
      `${BASE_URL}maintenance/workorder/`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log(
      "❌ Error fetching work orders:",
      error.response?.data || error
    );
    throw error;
  }
};

/**
 * ✅ Update work order (PUT)
 * @param {string} workOrderId - ex: WO-2025-0001
 * @param {Object} payload - update fields
 */
export const updateWorkOrder = async (workOrderId, payload) => {
  try {
    const token = await getAccessToken();

    const response = await axios.put(
      `${BASE_URL}maintenance/workorder/${workOrderId}/`,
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
      "❌ Error updating work order:",
      error.response?.data || error
    );
    throw error;
  }
};
