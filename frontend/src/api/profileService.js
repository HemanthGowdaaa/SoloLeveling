import api from './axios';

const profileService = {
  /**
   * Fetch the user profile from the backend
   * GET /api/profile/
   */
  async getProfile() {
    try {
      const response = await api.get('/profile/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      throw error;
    }
  },

  /**
   * Update player name on the backend
   * PUT /api/profile/update/ (example - adjust based on actual backend)
   * For now, we'll just update locally and sync on boot
   */
  async updateProfile(profileData) {
    try {
      const response = await api.put('/profile/', profileData);
      return response.data;
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  },

  async searchInterests(query) {
    try {
      const response = await api.get('/interests/search/', { params: { q: query } });
      return response.data;
    } catch (error) {
      console.error('Failed to search interests:', error);
      throw error;
    }
  },

  async addInterest(interestName) {
    try {
      const response = await api.post('/interests/add/', { name: interestName });
      return response.data;
    } catch (error) {
      console.error('Failed to add interest:', error);
      throw error;
    }
  },

  async removeInterest(interestId) {
    try {
      const response = await api.post('/interests/remove/', { interest_id: interestId });
      return response.data;
    } catch (error) {
      console.error('Failed to remove interest:', error);
      throw error;
    }
  },
};

export default profileService;