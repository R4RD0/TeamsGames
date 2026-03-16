var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import { PropertyPaneTextField } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import App from './components/App';
var DailyGameWebPart = /** @class */ (function (_super) {
    __extends(DailyGameWebPart, _super);
    function DailyGameWebPart() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    DailyGameWebPart.prototype.render = function () {
        var _a, _b;
        var siteUrl = this.properties.siteUrl || this.context.pageContext.web.absoluteUrl;
        var element = React.createElement(App, {
            siteUrl: siteUrl,
            gameId: this.properties.gameId || 'wordle',
            spHttpClient: this.context.spHttpClient,
            userDisplayName: this.context.pageContext.user.displayName,
            userLoginName: this.context.pageContext.user.loginName,
            userEmail: this.context.pageContext.user.email,
            aadUserId: ((_b = (_a = this.context.pageContext.aadInfo) === null || _a === void 0 ? void 0 : _a.userId) === null || _b === void 0 ? void 0 : _b.toString()) || '',
        });
        ReactDom.render(element, this.domElement);
    };
    DailyGameWebPart.prototype.onDispose = function () {
        ReactDom.unmountComponentAtNode(this.domElement);
    };
    Object.defineProperty(DailyGameWebPart.prototype, "dataVersion", {
        get: function () {
            return Version.parse('1.0');
        },
        enumerable: false,
        configurable: true
    });
    DailyGameWebPart.prototype.getPropertyPaneConfiguration = function () {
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
    };
    return DailyGameWebPart;
}(BaseClientSideWebPart));
export default DailyGameWebPart;
//# sourceMappingURL=DailyGameWebPart.js.map