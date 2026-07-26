import { Schema, model } from 'mongoose';
import { ICameraDocument } from '../interfaces/models.interface';

const CameraSchema = new Schema<ICameraDocument>(
  {
    cameraId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
    },
    ipAddress: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      lat: {
        type: Number,
        required: true,
      },
      lng: {
        type: Number,
        required: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

export default model<ICameraDocument>('Camera', CameraSchema);
