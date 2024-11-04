import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    HasMany,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import { Location } from "./Location";
import { Review } from "./Review";
import Role from "./Role";
import Group from "./Group";

/**
 * Model representing a User.
 * Each user has a unique ID, first name, last name, email, location, and timestamps.
 */
@Table({ tableName: "users", timestamps: false })
export default class User extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        user_id!: string;

    @Index("user_google_id_index")
    @Column({ type: DataType.STRING, allowNull: false })
        google_id!: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: true })
        location_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
        created_at!: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
        updated_at!: number;

    @BelongsTo(() => Location)
        locations!: Location[];

    @HasMany(() => Review)
        reviews!: Review[];

    @HasMany(() => Group)
        groups!: Group[];

    @HasMany(() => Role)
        roles!: Role[];
}
