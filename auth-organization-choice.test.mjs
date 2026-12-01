import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('./discover-prototype-v2.html', import.meta.url), 'utf8');

test('signup activation routes through organization choice before workspace setup', () => {
  assert.match(html, /authOpenOrganizationChoice\(\)/);
  assert.match(html, /signup-profile/);
  assert.match(html, /Request to join/);
  assert.match(html, /Create a separate organization/);
  assert.match(html, /authRequestOrgJoin/);
  assert.match(html, /authRenderOrganizationPanel/);
  assert.match(html, /company-logos\/03-gusto\.png/);
  assert.match(html, /else if\(signup\)\{\s*let main=gate\.querySelector\('\.auth-split-main'\)/);
  assert.match(html, /function authBackToAccountDetails\(\)/);
  assert.match(html, /Back to account details/);
  assert.match(html, /authSignupDetails=\{email:'',firstName:'',lastName:'',company:''\}/);
  const activation = html.indexOf("if(form.dataset.authStep==='create-password'){");
  const verification=fs.readFileSync(new URL('./auth-states.js',import.meta.url),'utf8');
  assert.match(verification,/verification=null;[\s\S]*?screen\('You’re all set'[\s\S]*?onclick="authOpenOrganizationChoice\(\)"/);
  const setup = html.indexOf('function authStartWorkspaceSetup(provider=');
  assert.ok(activation > setup && html.slice(activation,activation+220).includes('AuthStates.startVerification()'), 'activation starts verification before the organization choice');
});

test('returning to account details retains signup fields for editing', () => {
  assert.match(html, /value="\$\{esc\(authSignupDetails\.firstName\)\}"/);
  assert.match(html, /value="\$\{esc\(authSignupDetails\.lastName\)\}"/);
  assert.match(html, /email:form\.elements\.email\?\.value\?\.trim\(\)\|\|authSignupDetails\.email\|\|authEmailValue/);
  // Company is collected at the organization setup step, after verification.
  assert.match(html, /companyDefault=kind==='company'\?\(authOrgName\.trim\(\)\|\|authSignupDetails\.company/);
  assert.match(html, /authSignupDetails=\{\s*email:form\.elements\.email/);
  assert.match(html, /renderAuth\('signup'\)/);
});

test('new organization choices use simplified generated onboarding icons', () => {
  assert.match(html, /assets\/onboarding\/create-company-glass\.png/);
  assert.match(html, /assets\/onboarding\/separate-workspace-glass\.png/);
  assert.match(html, /\.auth-org-icon\.illustration/);
  assert.ok(fs.existsSync(new URL('./assets/onboarding/create-company-glass.png', import.meta.url)));
  assert.ok(fs.existsSync(new URL('./assets/onboarding/separate-workspace-glass.png', import.meta.url)));
});

test('organization choice preserves recovery and login paths', () => {
  assert.match(html, /authOpenForgotPassword/);
  assert.match(html, /authForgotConfirmationMarkup/);
  assert.match(html, /authFinishOrganization/);
});

test('email sign-in and account creation use separate paths', () => {
  assert.match(html, /function authLoginPasswordMarkup\(\)/);
  assert.match(html, /<button class="auth-continue" type="submit" disabled>Sign in<\/button>/);
  assert.match(html, /if\(loginEmailStep\)\{\s*authEmailValue=value; authLoginStep='password';/);
  assert.doesNotMatch(html, /authEmailValue=value; authLoginStep='profile';/);
  assert.match(html, /onclick="authOpenCreateAccount\(\)">Create account/);
  assert.match(html, /data-auth-mode="signup" data-auth-step="signup-profile"/);
});

test('social sign-up uses provider identity without reopening profile fields', () => {
  assert.match(html, /function authStartSignupWithProvider\(provider\)\{[\s\S]*?authOpenOrganizationChoice\(\);/);
  assert.doesNotMatch(html, /function authStartSignupWithProvider\(provider\)\{\s*authOpenSignupDetails\(provider\);\s*\}/);
});

test('all auth subflows expose the shared top back control', () => {
  assert.match(html, /authMountFlowBackHeader\('Back to email','authEditEmail\(\)'\)/);
  assert.match(html, /authMountFlowBackHeader\('Back to sign in','authReturnToLogin\(\)'\)/);
  assert.match(html, /authMountFlowBackHeader\('Back to account details','authBackToAccountDetails\(\)'\)/);
});

test('matched organization state can be previewed directly', () => {
  assert.match(html, /const orgPreview=params\.get\('authOrgPreview'\)/);
  assert.match(html, /const joinStatus=params\.get\('authJoinStatus'\)/);
  assert.match(html, /authRenderOrganizationPanel\(joinStatus==='pending'\?authJoinPendingMarkup\(\):authJoinDecisionMarkup\(joinStatus\)\)/);
});

test('new organizations collect editable workspace details before setup runs', () => {
  assert.match(html, /function authOpenOrganizationSetup\(kind='company'\)/);
  assert.match(html, /data-auth-step="organization-setup"/);
  assert.match(html, /Organization name/);
  assert.match(html, /Company website/);
  assert.match(html, /Create workspace/);
  assert.match(html, /if\(form\.dataset\.authStep==='organization-setup'\)/);
  assert.match(html, /authFinishOrganization\('Created organization'\)/);
});

test('organization options are neutral until the user acts', () => {
  assert.doesNotMatch(html, /auth-org-option primary/);
  assert.match(html, /function authRenderOrganizationPanel\(markup,focusSelector='\.auth-org-card'\)/);
});

test('join requests hold workspace access until an admin decides', () => {
  assert.match(html, /authJoinRequest=\{status:'pending'/);
  assert.match(html, /<h1 class="auth-title" id="authOrgTitle">Request sent to \$\{esc\(name\)\}’s admin<\/h1>/);
  assert.doesNotMatch(html, /function authFinishJoinRequest/);
  assert.match(html, /function openWorkspaceNotifications\(\)/);
  assert.match(html, /function resolveWorkspaceAccess\(status\)/);
  assert.match(html, /Approve request/);
  assert.match(html, /Request not approved/);
  assert.match(html, /You’re in/);
  assert.match(html, /const accessRequestPreview=params\.get\('accessRequest'\)/);
  assert.match(html, /if\(accessRequestPreview\)requestAnimationFrame\(\(\)=>openWorkspaceNotifications\(\)\)/);
});
