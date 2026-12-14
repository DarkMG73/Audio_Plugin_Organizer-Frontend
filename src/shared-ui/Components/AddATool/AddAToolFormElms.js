import styles from './AddAToolFormElms.module.css';
import React, { useState, useEffect, Fragment } from 'react';
import FormInput from '../../UI/Form/FormInput/FormInput';
import GetPluginFormInputsWithOptions from '../../Hooks/GetPluginFormInputsWithOptions';
import { useSelector } from 'react-redux';
import { getAllFunctionOptions } from '../../Hooks/utility';

const EDIT_SECTIONS = [
  {
    id: 'identity',
    title: 'Identity',
    hint: 'Name, maker, and how this plugin sits in your library.',
    names: ['name', 'company', 'status'],
  },
  {
    id: 'functions',
    title: 'Functions',
    hint: 'Tap every role this tool plays. Groups match the plugin dossier.',
    names: ['functions'],
  },
  {
    id: 'character',
    title: 'Color & Precision',
    hint: 'Character first, then the technical profile.',
    names: ['color', 'precision'],
  },
  {
    id: 'studio',
    title: 'Studio flags',
    hint: 'Rating, favorite, and oversampling.',
    names: ['rating', 'favorite', 'oversampling'],
  },
  {
    id: 'links',
    title: 'Links & photo',
    hint: 'Product page and artwork for this plugin.',
    names: ['productURL', 'photoURL'],
  },
  {
    id: 'notes',
    title: 'Notes',
    hint: 'Session reminders, routing tricks, or anything you want later.',
    names: ['notes'],
  },
];

function applyCompanyOptions(groups, toolsMetadata) {
  if (!Array.isArray(groups) || groups.length === 0) return [];
  return groups.map((innerGroup) =>
    innerGroup.map((group) => {
      const newGroup = { ...group };
      if (
        Object.hasOwn(group, 'title') &&
        group.title.toLowerCase().replaceAll(' ', '') === 'company'
      ) {
        newGroup.options = toolsMetadata.company;
      }
      return newGroup;
    }),
  );
}

function initialFormGroups(formData, toolsSchema, toolsMetadata) {
  if (formData && formData.length) {
    return applyCompanyOptions(formData, toolsMetadata);
  }
  const schemaFields = GetPluginFormInputsWithOptions(
    toolsSchema,
    toolsMetadata,
  );
  if (schemaFields && schemaFields.length) {
    return applyCompanyOptions([schemaFields], toolsMetadata);
  }
  return [];
}

function fieldParentName(formDataGroup) {
  let preFilledData = null;
  formDataGroup.forEach((topicGroup) => {
    if (topicGroup.name === 'name') {
      if (
        topicGroup &&
        Object.hasOwn(topicGroup, 'preFilledData') &&
        topicGroup.preFilledData
      )
        preFilledData = topicGroup.preFilledData;
    }
  });
  return preFilledData;
}

function renderFormInput(inputData, i, index, preFilledData, props) {
  return (
    <FormInput
      key={'addtoolformelms-4' + i}
      formNumber={index}
      inputDataObj={inputData}
      requiredError={props.requiredError}
      parentName={preFilledData}
    />
  );
}

function EditFormSections({ formDataGroup, index, props }) {
  const preFilledData = fieldParentName(formDataGroup);
  const byName = new Map();
  formDataGroup.forEach((inputData, i) => {
    if (inputData && inputData.name) byName.set(inputData.name, { inputData, i });
  });

  const renderNamed = (name) => {
    const entry = byName.get(name);
    if (!entry) return null;
    return renderFormInput(
      entry.inputData,
      entry.i,
      index,
      preFilledData,
      props,
    );
  };

  const leftover = formDataGroup.filter(
    (inputData) =>
      inputData &&
      inputData.name &&
      !EDIT_SECTIONS.some((section) => section.names.includes(inputData.name)),
  );
  const hiddenLeftover = leftover.filter(
    (inputData) => inputData.type === 'hidden',
  );
  const visibleLeftover = leftover.filter(
    (inputData) => inputData.type !== 'hidden',
  );

  return (
    <Fragment>
      {EDIT_SECTIONS.map((section) => {
        const fields = section.names.map(renderNamed).filter(Boolean);
        if (fields.length === 0) return null;
        return (
          <section
            key={'edit-section-' + section.id}
            className={
              styles['edit-section'] +
              ' ' +
              styles['edit-section-' + section.id] +
              ' edit-section edit-section-' +
              section.id
            }
          >
            <header className={styles['edit-section-head']}>
              <h3>{section.title}</h3>
              {section.hint ? <p>{section.hint}</p> : null}
            </header>
            <div
              className={
                styles['edit-section-body'] +
                ' edit-section-body edit-section-body-' +
                section.id
              }
            >
              {fields}
            </div>
          </section>
        );
      })}
      {hiddenLeftover.map((inputData) => (
        <input
          key={'scan-persist-' + index + '-' + inputData.name}
          type="hidden"
          name={index + '#' + inputData.name}
          value={
            Array.isArray(inputData.preFilledData)
              ? inputData.preFilledData.join(',')
              : inputData.preFilledData || ''
          }
        />
      ))}
      {visibleLeftover.length > 0 && (
        <details
          className={
            styles['edit-advanced'] + ' edit-section edit-section-advanced'
          }
        >
          <summary>Advanced IDs</summary>
          <div className={styles['edit-section-body'] + ' edit-section-body'}>
            {visibleLeftover.map((inputData) =>
              renderFormInput(
                inputData,
                byName.get(inputData.name)?.i ?? inputData.name,
                index,
                preFilledData,
                props,
              ),
            )}
          </div>
        </details>
      )}
    </Fragment>
  );
}

function AddAToolFormElms(props) {
  const [formOpen, setFormOpen] = useState(true);
  const formRefresh = props.formRefresh ? props.formRefresh : true;
  const { toolsMetadata, toolsSchema } = useSelector(
    (state) => state.toolsData,
  );
  const [formInputData, setFormInputData] = useState(() =>
    GetPluginFormInputsWithOptions(toolsSchema, toolsMetadata),
  );
  const [newFormInputData, setNewFormInputData] = useState(() =>
    initialFormGroups(props.formData, toolsSchema, toolsMetadata),
  );

  ////////////////////////////////////////
  /// EFFECTS
  ////////////////////////////////////////
  useEffect(() => {
    const pluginFormWithOptions = GetPluginFormInputsWithOptions(
      toolsSchema,
      toolsMetadata,
    );
    setFormInputData(pluginFormWithOptions);
  }, [toolsMetadata.company]);

  ////////////////////////////////////////
  /// Additional Functionality
  ////////////////////////////////////////
  // spreadsheet upload sends
  // nested data groups, so blank
  // form requests need to be nested here

  useEffect(() => {
    if (formInputData) {
      const output = props.formData ? props.formData : [formInputData];
      setNewFormInputData(applyCompanyOptions(output, toolsMetadata));
    }
  }, [formInputData]);

  function cancelQuestionFormButtonHandler(e) {
    e.preventDefault();
    const close = window.DayPilot.confirm(
      'Are you sure you want to cancel this specific item? Any data input for this item will be lost (other items in this plugin entry form will not be affected)? ',
    )
      .then(function (args) {
        if (!args.canceled) {
          // if (!props.ignoreFormOpen) setFormOpen(false);
          // if (props.setFormParentOpen) props.setFormParentOpen(false);
          if (props.cancelOneForm) props.cancelOneForm(e);
        }
      })
      .catch((e) => {
        console.log('Error: ' + e);
      });
  }

  // if (newFormInputData.length > 0) {
  //    newFormInputData[0].forEach((group) => {
  //       // To make the flow of the options through the form clearer, we set fixed numbers and booleans as strings
  //       if (group.name === "rating") group.options = ["1", "2", "3", "4", "5"];
  //       if (group.name === "favorite" || group.name === "oversampling")
  //          group.options = ["True", "False"];
  //       // Format user added functions to match stock functions
  //       if (group.name === "functions") {
  //          group.options = getAllFunctionOptions(toolsMetadata);
  //       }
  //    });
  // }

  ////////////////////////////////////////
  /// OUTPUT
  ////////////////////////////////////////
  return (
    <Fragment key={'addtoolformelms-1' + formRefresh}>
      {formOpen && (
        <div
          key={'addtoolformelms-scrollswrap'}
          className={styles['scroll-wrap'] + ' ' + 'scroll-wrap'}
        >
          {newFormInputData.map((formDataGroup, index) => (
            <Fragment key={'addtoolformelms-2' + index}>
              <div
                key={'addtoolformelms-1'}
                className={
                  styles['form-group-wrap'] +
                  ' ' +
                  'form-group-wrap' +
                  (props.variant === 'edit'
                    ? ' ' + styles.editVariant + ' edit-variant'
                    : '')
                }
              >
                {/* This hidden input separates input groups */}
                <input
                  key={'addtoolformelms-3'}
                  name="NEWGROUP"
                  defaultValue="NEWGROUP"
                  hidden
                />
                {props.variant === 'edit' ? (
                  <EditFormSections
                    formDataGroup={formDataGroup}
                    index={index}
                    props={props}
                  />
                ) : (
                  formDataGroup.map((inputData, i) =>
                    renderFormInput(
                      inputData,
                      i,
                      index,
                      fieldParentName(formDataGroup),
                      props,
                    ),
                  )
                )}
                {!props.hideCancelButton && (
                  <button
                    key={'addtoolformelms-5'}
                    className={
                      styles['close-item-form-button'] +
                      ' ' +
                      'close-item-form-button'
                    }
                    onClick={cancelQuestionFormButtonHandler}
                    style={props.cancelButtonStyles}
                    data-form-number={index}
                  >
                    Cancel Form
                  </button>
                )}
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </Fragment>
  );
}

export default AddAToolFormElms;
