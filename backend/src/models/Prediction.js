import mongoose from 'mongoose';

export const PREDICTION_BUCKETS = ['0-5', '6-10', '11+'];
export const PREDICTION_STATUSES = ['open', 'locked', 'scored'];

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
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
    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    predictedBucket: {
      type: String,
      enum: PREDICTION_BUCKETS,
      required: true,
    },
    actualRuns: {
      type: Number,
      default: null,
      min: 0,
    },
    actualBucket: {
      type: String,
      enum: [...PREDICTION_BUCKETS, null],
      default: null,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: PREDICTION_STATUSES,
      default: 'open',
      index: true,
    },
  },
  { timestamps: true }
);

predictionSchema.index(
  { userId: 1, matchId: 1, inningsNumber: 1, overNumber: 1 },
  { unique: true }
);

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
