import { Version } from '@microsoft/sp-core-library';
import { IPropertyPaneConfiguration } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
export interface IDailyGameWebPartProps {
    siteUrl: string;
    gameId: string;
}
export default class DailyGameWebPart extends BaseClientSideWebPart<IDailyGameWebPartProps> {
    render(): void;
    protected onDispose(): void;
    protected get dataVersion(): Version;
    protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration;
}
//# sourceMappingURL=DailyGameWebPart.d.ts.map