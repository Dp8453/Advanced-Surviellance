import Camera from '../models/Camera';
import { ICamera, ICameraDocument } from '../interfaces/models.interface';

export class CameraRepository {
  async findByCameraId(cameraId: string): Promise<ICameraDocument | null> {
    return Camera.findOne({ cameraId });
  }

  async create(cameraData: ICamera): Promise<ICameraDocument> {
    return Camera.create(cameraData);
  }

  async countAll(): Promise<number> {
    return Camera.countDocuments({});
  }

  async insertMany(cameras: ICamera[]): Promise<ICameraDocument[]> {
    return Camera.insertMany(cameras) as unknown as ICameraDocument[];
  }
}

export const cameraRepository = new CameraRepository();
