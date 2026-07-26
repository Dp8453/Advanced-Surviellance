import User from '../models/User';
import { IUser, IUserDocument } from '../interfaces/models.interface';

export class UserRepository {
  async findByEmail(email: string): Promise<IUserDocument | null> {
    return User.findOne({ email });
  }

  async findById(id: string): Promise<IUserDocument | null> {
    return User.findById(id);
  }

  async findByIdWithoutPassword(id: string): Promise<IUserDocument | null> {
    return User.findById(id).select('-password');
  }

  async create(userData: IUser): Promise<IUserDocument> {
    return User.create(userData);
  }

  async save(userDoc: IUserDocument): Promise<IUserDocument> {
    return userDoc.save();
  }
}

export const userRepository = new UserRepository();
