import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import { IPropertyPaneConfiguration, PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import App from './components/App';
import { IAppProps } from './components/IAppProps';

export interface IDailyGameWebPartProps {
  siteUrl: string;
  gameId: string;
}

export default class DailyGameWebPart extends BaseClientSideWebPart<IDailyGameWebPartProps> {
  public render(): void {
    const siteUrl = this.properties.siteUrl || this.context.pageContext.web.absoluteUrl;

    const element: React.ReactElement<IAppProps> = React.createElement(App, {
      siteUrl,
      gameId: this.properties.gameId || 'wordle',
      spHttpClient: this.context.spHttpClient,
      userDisplayName: this.context.pageContext.user.displayName,
      userLoginName: this.context.pageContext.user.loginName,
      userEmail: this.context.pageContext.user.email,
      aadUserId: (this.context.pageContext.aadInfo as any)?.userId?.toString() || '',
    });

    ReactDom.render(element, this.domElement);
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: 'TeamsGames Settings' },
          groups: [
            {
              groupName: 'Configuration',
              groupFields: [
                PropertyPaneTextField('siteUrl', {
                  label: 'TeamsGames Data Site URL',
                  description: 'Leave blank to use current site',
                }),
                PropertyPaneTextField('gameId', {
                  label: 'Game ID',
                  description: 'e.g. wordle',
                }),
              ],
            },
          ],
        },
      ],
    };
  }
}
