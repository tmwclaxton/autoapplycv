/**
 * Draft All consent checkboxes: required privacy/terms vs marketing/future recruitment opt-ins.
 * Lives under extension/src/shared/draft-all/ with pipeline and answer-utils.
 */
import { normalizeQuestionLabel } from '../draft-all-optimizations.js';
import { isMeaningfulAnswer } from './answer-utils.js';

/**
 * Required certification / terms checkboxes should be auto-accepted.
 * Skip marketing SMS / newsletter opt-ins unless they are the only consent copy.
 */
export function isMarketingOrFutureConsentField(field) {
    const label = String(field?.label || field?.question || '');
    const optionsText = Array.isArray(field?.options) ? field.options.join(' ') : '';
    const text = normalizeQuestionLabel(`${label} ${optionsText}`);

    if (!text) {
        return false;
    }

    return /\b(sms|text messages?|newsletter|marketing|promotional emails?|future job opportunities|contact me about|future recruitment|przyszł(?:ych|ym|e)\b.*rekrut)/i.test(text);
}

export function isAgreementCheckboxField(field) {
    if (String(field?.field_type || '').toLowerCase() !== 'checkbox') {
        return false;
    }

    const label = String(field.label || field.question || '');
    const optionsText = Array.isArray(field.options) ? field.options.join(' ') : '';
    const text = normalizeQuestionLabel(`${label} ${optionsText}`);

    if (!text) {
        return false;
    }

    if (isMarketingOrFutureConsentField(field)) {
        return false;
    }

    return /\b(i certify|i have read|i understand|i agree|applicant statement|terms (?:and|&) conditions|privacy policy|acknowledge|true complete and correct|wyrażam zgodę|polityk[aę] prywatności)\b/.test(text)
        && !/\bprzyszł/.test(text);
}

export function resolveAgreementCheckboxAnswer(field) {
    if (!isAgreementCheckboxField(field)) {
        return '';
    }

    const options = (Array.isArray(field.options) ? field.options : [])
        .map((option) => String(option ?? '').trim())
        .filter((option) => option !== '');

    const affirmative = options.find((option) => (
        /^(yes\b|i (?:agree|certify|have read|understand|accept|consent|provide))/i.test(option)
    ));

    return affirmative || options[0] || 'yes';
}

export function partitionAgreementCheckboxFields(fields) {
    const agreementAnswers = [];
    const remainingFields = [];

    for (const field of fields || []) {
        const answer = resolveAgreementCheckboxAnswer(field);

        if (isMeaningfulAnswer(answer)) {
            agreementAnswers.push({
                ref: field.ref,
                label: field.label || field.question || '',
                field_type: field.field_type,
                options: field.options ?? null,
                dom: field.dom || null,
                answer,
            });
        } else {
            remainingFields.push(field);
        }
    }

    return { agreementAnswers, remainingFields };
}

/**
 * Drop voluntary marketing / future-jobs opt-ins from LLM and memo apply paths.
 */
export function partitionMarketingConsentFields(fields) {
    const remainingFields = [];

    for (const field of fields || []) {
        if (!isMarketingOrFutureConsentField(field)) {
            remainingFields.push(field);
        }
    }

    return { remainingFields };
}
