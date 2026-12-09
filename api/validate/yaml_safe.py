"""A strict YAML loader for untrusted input (pasted or generated SKILL.md files)."""

import yaml


# -------- Strict loader: safe types only, no duplicate keys, no aliases --------
class _StrictLoader(yaml.SafeLoader):
    def compose_node(self, parent, index):
        # Aliases let a tiny file expand into a huge one ("billion laughs").
        if self.check_event(yaml.AliasEvent):
            raise yaml.YAMLError("YAML aliases (*name) are not allowed")
        return super().compose_node(parent, index)

    def construct_mapping(self, node, deep=False):
        seen = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            try:
                duplicate = key in seen
            except TypeError:
                raise yaml.YAMLError("YAML keys must be plain values") from None
            if duplicate:
                raise yaml.YAMLError(f"duplicate key: {key}")
            seen.add(key)
        return super().construct_mapping(node, deep)


def load_yaml(text: str):
    """Parse YAML text; raises yaml.YAMLError on unsafe or invalid input."""
    return yaml.load(text, Loader=_StrictLoader)
