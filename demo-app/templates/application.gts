import type { TOC } from '@ember/component/template-only';
import type { ApplicationRouteModel } from 'demo-app/routes/application';

export interface ApplicationTemplateSignature {
  Args: {
    model: ApplicationRouteModel;
  };
}

const ApplicationTemplate: TOC<ApplicationTemplateSignature> = <template>
  <main>
    <h1>
      ember-webmcp Demo app
    </h1>

    <p>
      {{#if @model.isServiceAvailable}}
        WebMcpService is available.
      {{else}}
        WebMcpService is not available.
      {{/if}}
    </p>

    {{outlet}}
  </main>
</template>;

export default ApplicationTemplate;
