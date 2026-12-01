/**
 * SurveyController. These tables (except customer_feedback) are not in the current DB,
 * so the inserts fail with a 500 exactly as they did on the Laravel server.
 */
import { input } from '../../middlewares/legacyInput.js';
import { insert } from '../../utils/legacy/db.js';
import { jsonEncode } from '../../utils/legacy/php.js';

const stored = (res) => res.json({ Sucess: true, Message: 'Data Stored' });
const pick = (req, keys) => Object.fromEntries(keys.map((k) => [k, input(req, k)]));
const map = (req, pairs) => Object.fromEntries(pairs.map(([out, inKey]) => [out, input(req, inKey)]));

export async function requisitionSurveyForm(req, res) {
  await insert('survey_requisition_form', {
    ...pick(req, ['lab', 'company_name', 'date_of_sampling', 'sample_received_in_lab', 'sample_condition', 'sample_collected_by']),
    table1: jsonEncode(map(req, [['feild_code', 'table1_feild_code'], ['sample_locations', 'sample_locations'], ['source_of_samples', 'source_of_samples'], ['types_of_samples', 'types_of_samples'], ['container_used', 'container_used']])),
    table2: jsonEncode(map(req, [['feild_code', 'table2_feild_codes'], ['preservation', 'preservation'], ['parameters_to_be_analysed', 'parameters_to_be_analysed'], ['custumers_name', 'custumers_name'], ['feild_sampling_staff', 'feild_sampling_staff'], ['signature', 'signature']])),
  });
  return stored(res);
}

export async function customerFeedback(req, res) {
  await insert('customer_feedback', pick(req, ['customer_name', 'address', 'telephone_no', 'quality_of_testing', 'timely_dispatch_of_reports', 'handling_of_complaint', 'Total_SCORE', 'feedbacker_name', 'date', 'signature']));
  return stored(res);
}

export async function surveyNoise(req, res) {
  await insert('survey_noise', pick(req, ['field_code', 'location_of_monitoring', 'instrument_code', 'source_of_code', 'morning_time', 'reading', 'monitored_by', 'morning_date', 'signature']));
  return stored(res);
}

export async function surveyWater(req, res) {
  await insert('survey_water', pick(req, ['field_code', 'Sampling_location', 'collected_by', 'morning_date', 'morning_time', 'water_body_type', 'anthropogenic_activities', 'weather_condition', 'cellulose_glass', 'water_temperature', 'ph', 'odor', 'colour', 'flow', 'depth', 'signature']));
  return stored(res);
}

const triple = (req, n, names = ['initial', 'final', 'calculated']) => jsonEncode(Object.fromEntries(names.map((k) => [`${k}${n}`, input(req, `${k}${n}`)])));
const renamed = (req, pairs) => jsonEncode(map(req, pairs));

export async function surveyAaqm(req, res) {
  await insert('survey_AAQM', {
    ...pick(req, ['field_code', 'Sampling_location', 'started_date', 'started_time', 'closed_date', 'closed_time', 'instrument_id', 'temperature', 'huminidity', 'wind_direction']),
    PM_10_monitoring: renamed(req, [['filter_paper_code', 'filter_paper_code4'], ['time_period', 'time_period4'], ['initial_weight_of_filter', 'initial_weight_of_filter4'], ['final_weight_of_filter', 'final_weight_of_filter4']]),
    manometer_reading: triple(req, 1),
    time_totalizer: triple(req, 2),
    volume_of_passed: triple(req, 3),
    PM_2_monitoring: renamed(req, [['filter_paper_code', 'filter_paper_code5'], ['time_period', 'time_period5'], ['initial_weight_of_filter', 'initial_weight_of_filter5'], ['final_weight_of_filter', 'final_weight_of_filter5']]),
    Manometer_reading_m: triple(req, 6),
    time_totalizer_reading_m: triple(req, 7),
    volume_of_passed_m: triple(req, 8),
    gaseous_monitoring: input(req, 'gaseous_monitoring'),
    volume_of_absolute_so: triple(req, 9, ['absolute_vol', 'remaining_vol']),
    rotameter_reading_so: renamed(req, [['initial', 'initial10'], ['final', 'final10'], ['calculated', 'calculated10']]),
    volume_of_absorbent_no: renamed(req, [['absolute_vol', 'absolute_vol11'], ['remaining_vol', 'remaining_vol11']]),
    rotameter_reading_no: renamed(req, [['initial1', 'initial12'], ['final1', 'final12'], ['calculated1', 'calculated12']]),
    volume_of_absorbent_o: renamed(req, [['absolute_vol', 'absolute_vol13'], ['remaining_vol', 'remaining_vol13']]),
    rotameter_reading_o: renamed(req, [['initial', 'initial14'], ['final', 'final14'], ['calculated', 'calculated14']]),
    volume_of_absorbent_NH: renamed(req, [['absolute_vol', 'absolute_vol15'], ['remaining_vol', 'remaining_vol15']]),
    rotameter_reading_NH: renamed(req, [['initial', 'initial16'], ['final', 'final16'], ['calculated', 'calculated16']]),
    ...pick(req, ['monitored_by', 'checked_by', 'signature']),
  });
  return stored(res);
}

export async function surveyEmission(req, res) {
  await insert('survey_Emission', {
    ...pick(req, ['field_code', 'thimble_type', 'thimble_code', 'monitoring_point', 'started_date', 'started_time', 'closed_date', 'closed_time', 'stack_kit_id', 'type_of_stack', 'type_of_fuel', 'Thimble_No', 'Initial_Weight', 'Final_Weight', 'Difference', 'material_of_construction', 'stack_top', 'stack_atteched_to', 'capacity', 'monitoring_platform', 'ampere_generated', 'inside_diameter_of_stack', 'cross_sectional']),
    ambient_temperature: renamed(req, [['ambient1st', 'ambient1st'], ['ambient2nd', 'ambient2nd'], ['ambient3rd', 'ambient3rd'], ['ambient4th', 'ambient4th'], ['ambient5th', 'ambient5th']]),
    barometric_pressure: input(req, 'barometric_pressure'),
    flue_gas_temperature: renamed(req, [['ambient6', 'ambient6'], ['ambient7', 'ambient7'], ['ambient8', 'ambient8'], ['ambient9', 'ambient9'], ['ambient10', 'ambient10']]),
    ...pick(req, ['absolute_stack_pressure', 'no_travers_as_per', 'pilot_tube_constant', 'stack_gas_deferntial', 'amrithismetic_mean_of_all', 'monitoring_done_by', 'checked_by', 'signature']),
  });
  return stored(res);
}

export async function survey(req, res) {
  await insert('survey', { img: input(req, 'img'), region: jsonEncode(input(req, 'region')) });
  return stored(res);
}
