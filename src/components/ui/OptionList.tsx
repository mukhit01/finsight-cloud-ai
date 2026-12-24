export interface Option {
  value: string;
  label: string;
}

/** The <option> elements for a select. */
const OptionList = ({ options }: { options: Option[] }) =>
  options.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  ));

export default OptionList;
