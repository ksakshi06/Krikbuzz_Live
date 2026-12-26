import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true, uppercase: true },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      default: 'TBD',
      trim: true,
    },
    format: {
      type: String,
      enum: ['T20', 'ODI', 'TEST'],
      default: 'T20',
    },
    maxOvers: {
      type: Number,
      default: 20,
      min: 1,
    },
    teams: {
      teamA: { type: teamSchema, required: true },
      teamB: { type: teamSchema, required: true },
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'innings_break', 'completed'],
      default: 'upcoming',
    },
    currentInnings: {
      type: Number,
      default: 1,
      min: 1,
      max: 2,
    },
    lastSequence: {
      type: Number,
      default: 0,
      min: 0,
    },
    summary: {
      totalRuns: { type: Number, default: 0, min: 0 },
      totalWickets: { type: Number, default: 0, min: 0, max: 10 },
      legalBalls: { type: Number, default: 0, min: 0 },
      overs: { type: String, default: '0.0' },
    },
  },
  { timestamps: true }
);

const Match = mongoose.model('Match', matchSchema);

export default Match;
