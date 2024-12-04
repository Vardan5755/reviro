export interface Consumer
{
    handle(message: any): Promise<void>;
}
