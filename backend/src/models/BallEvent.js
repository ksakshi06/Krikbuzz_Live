import mongoose from 'mongoose';

const extrasSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['none', 'wide', 'no_ball', 'bye', 'leg_bye'],
      default: 'none',
    },
    runs: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const wicketSchema = new mongoose.Schema(
  {
    isWicket: { type: Boolean, default: false },
    kind: { type: String, default: null },
    playerOut: { type: String, default: null },
    fielder: { type: String, default: null },
  },
  { _id: false }
);

const ballEventSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    sequenceId: {
      type: Number,
      required: true,
      min: 1,
    },
    inningsNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },
    over: {
      type: Number,
      required: true,
      min: 0,
    },
    ball: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },
    isLegalDelivery: {
      type: Boolean,
      required: true,
      default: true,
    },
    batter: {
      type: String,
      required: true,
      trim: true,
    },
    bowler: {
      type: String,
      required: true,
      trim: true,
    },
    runs: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    extras: {
      type: extrasSchema,
      default: () => ({ type: 'none', runs: 0 }),
    },
    totalRuns: {
      type: Number,
      required: true,
      min: 0,
    },
    wicket: {
      type: wicketSchema,
      default: () => ({ isWicket: false, kind: null, playerOut: null, fielder: null }),
    },
    commentary: {
      type: String,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate sequence IDs within the same match
ballEventSchema.index({ matchId: 1, sequenceId: 1 }, { unique: true });

const BallEvent = mongoose.model('BallEvent', ballEventSchema);

export default BallEvent;
