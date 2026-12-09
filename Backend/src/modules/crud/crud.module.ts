import { Module } from "@nestjs/common";
import { CrudController } from "./crud.controller";
import { CrudService } from "./crud.service";

// NOTE: AppModule mein yeh sab se aakhir mein import hota hai,
// taake specific routes (/auth, /orders/place ...) pehle match hon.
@Module({ controllers: [CrudController], providers: [CrudService], exports: [CrudService] })
export class CrudModule {}
