module.exports = {
  PORT: process.env.PORT || 3456,
  DB_PATH: process.env.DB_PATH || 'data/silk_sim.db',
  MAX_HISTORY_POINTS: 500,
  QUALITY_THRESHOLDS: {
    EXCELLENT: 80,
    GOOD: 60,
    MEDIUM: 40,
    POOR: 0
  },
  EVENNESS_CV_GRADES: {
    A: 1.5,
    B: 2.5,
    C: 4.0,
    D: 6.0
  }
};
