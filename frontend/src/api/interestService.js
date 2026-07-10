import api from './axios';

/**
 * interestService.js
 * ─────────────────────────────────────────────────────────
 * API service for Interest endpoints.
 * All calls require valid JWT token in Authorization header.
 * ─────────────────────────────────────────────────────────
 */

const interestService = {
  /**
   * GET /api/interests/
   * Fetch all available interests from the backend.
   */
  async getInterests() {
    try {
      const response = await api.get('/interests/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch interests:', error);
      throw error;
    }
  },

  /**
   * POST /api/interests/
   * Create a new interest (or get existing if duplicate).
   * @param {string} name - Interest name (required)
   * @param {string} description - Interest description (optional)
   */
  async createInterest(name, description = '') {
    try {
      const response = await api.post('/interests/', {
        name,
        description,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create interest:', error);
      throw error;
    }
  },

  /**
   * GET /api/user-interests/
   * Fetch current user's interests (requires auth).
   */
  async getUserInterests() {
    try {
      const response = await api.get('/user-interests/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch user interests:', error);
      throw error;
    }
  },

  /**
   * POST /api/user-interests/
   * Add an interest to current user (requires auth).
   * @param {number} interestId - ID of the interest to add
   */
  async addUserInterest(interestId) {
    try {
      const response = await api.post('/user-interests/', {
        interest_id: interestId,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to add user interest:', error);
      throw error;
    }
  },

  /**
   * DELETE /api/user-interests/{id}/
   * Remove an interest from current user (requires auth).
   * @param {number} userInterestId - ID of the UserInterest record to delete
   */
  async removeUserInterest(userInterestId) {
    try {
      const response = await api.delete(`/user-interests/${userInterestId}/`);
      return response.data;
    } catch (error) {
      console.error('Failed to remove user interest:', error);
      throw error;
    }
  },
};

export default interestService;
