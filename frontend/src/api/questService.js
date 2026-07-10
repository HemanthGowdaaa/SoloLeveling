import api from './axios';

const questService = {
  /**
   * Fetch daily quests from the backend
   * GET /api/quests/daily/
   */
  async getDailyQuests() {
    try {
      const response = await api.get('/quests/daily/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch daily quests:', error);
      throw error;
    }
  },

  async getTodayQuest() {
    try {
      const response = await api.get('/quests/today/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch today quest:', error);
      throw error;
    }
  },

  /**
   * Complete a quest on the backend
   * POST /api/quests/complete/
   * @param {number} questId - The ID of the quest to complete
   */
  async completeQuest(questId) {
    try {
      const response = await api.post('/quests/complete/', { quest_id: questId });
      return response.data;
    } catch (error) {
      console.error('Failed to complete quest:', error);
      throw error;
    }
  },
};

export default questService;