import { Restaurant } from "./restaurant.entity";
import { MenuCategory } from "./menu-category.entity";
import { MenuItem } from "./menu-item.entity";
import { DiningTable } from "./dining-table.entity";
import { Staff } from "./staff.entity";
import { Discount } from "./discount.entity";
import { Order } from "./order.entity";
import { Reservation } from "./reservation.entity";
import { StockItem } from "./stock-item.entity";
import { Rider } from "./rider.entity";
import { Delivery } from "./delivery.entity";
import { Plan } from "./plan.entity";
import { Invoice } from "./invoice.entity";
import { Gateway } from "./gateway.entity";
import { Transaction } from "./transaction.entity";
import { Theme } from "./theme.entity";
import { MenuTemplate } from "./menu-template.entity";
import { Game } from "./game.entity";
import { Agreement } from "./agreement.entity";
import { Ticket } from "./ticket.entity";
import { Announcement } from "./announcement.entity";
import { Notification } from "./notification.entity";
import { TeamMember } from "./team-member.entity";
import { ActivityLog } from "./activity-log.entity";
import { Setting } from "./setting.entity";
import { Camera } from "./camera.entity";
import { CameraIncident } from "./camera-incident.entity";
import { CameraAgent } from "./camera-agent.entity";

export { Restaurant, MenuCategory, MenuItem, DiningTable, Staff, Discount, Order, Reservation, StockItem, Rider, Delivery, Plan, Invoice, Gateway, Transaction, Theme, MenuTemplate, Game, Agreement, Ticket, Announcement, Notification, TeamMember, ActivityLog, Setting, Camera, CameraIncident, CameraAgent };

// TypeORM ko saari tables ki list
export const ENTITIES = [Restaurant, MenuCategory, MenuItem, DiningTable, Staff, Discount, Order, Reservation, StockItem, Rider, Delivery, Plan, Invoice, Gateway, Transaction, Theme, MenuTemplate, Game, Agreement, Ticket, Announcement, Notification, TeamMember, ActivityLog, Setting, Camera, CameraIncident, CameraAgent];
