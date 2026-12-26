import mongoose from 'mongoose';

const inningsSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    inningsNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },
    battingTeam: {
      type: String,
      required: true,
      trim: true,
    },
    bowlingTeam: {
      type: String,
      required: true,
      trim: true,
    },
    totalRuns: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalWickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },
    overs: {
      type: String,
      default: '0.0',
    },
    extras: {
      wides: { type: Number, default: 0, min: 0 },
      noBalls: { type: Number, default: 0, min: 0 },
      byes: { type: Number, default: 0, min: 0 },
      legByes: { type: Number, default: 0, min: 0 },
      total: { type: Number, default: 0, min: 0 },
    },
    target: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
  },
  { timestamps: true }
);

inningsSchema.index({ matchId: 1, inningsNumber: 1 }, { unique: true });

const Innings = mongoose.model('Innings', inningsSchema);

export default Innings;
