// demo-app/routes/application.ts
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import type { WebMcpService } from 'ember-webmcp';

export interface ApplicationRouteModel {
  isServiceAvailable: boolean;
}

export default class ApplicationRoute extends Route {
  @service('webmcp-service') declare webmcpService: WebMcpService;

  /**
   * Resolves initial data for the application template and confirms
   * that the addon service is registered in the Ember DI container.
   */
  model(): ApplicationRouteModel {
    return {
      isServiceAvailable: Boolean(this.webmcpService),
    };
  }
}
