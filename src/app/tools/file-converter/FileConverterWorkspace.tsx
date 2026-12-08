import React from "react";
import ClientFileConverter, {
  type ClientFileConverterProps,
} from "@/components/ClientFileConverter";

export default function FileConverterWorkspace(
  props: ClientFileConverterProps = {}
) {
  return <ClientFileConverter {...props} />;
}
