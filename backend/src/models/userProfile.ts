import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcrypt';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  skills: string[];
  resume: string;
  jobPreferences: {
    roles: string[];
    technologies: string[];
    experience: number;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  skills: [{ type: String }],
  resume: { type: String },
  jobPreferences: {
    roles: [{ type: String }],
    technologies: [{ type: String }],
    experience: { type: Number }
  }
}, { timestamps: true });

// Hash password before saving
UserSchema.pre('save', async function (this: IUser, next: (err?: Error) => void) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function (this: IUser, candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model<IUser>('User', UserSchema);