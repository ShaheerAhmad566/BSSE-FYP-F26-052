import { SetMetadata } from "@nestjs/common";

// Is decorator wale routes bina login ke chalte hain (customer QR app, login)
export const IS_PUBLIC = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC, true);
