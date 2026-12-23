# Devtools

The Devtools context provides desktop tools developers use in everyday work, beginning with text comparison.

## Comparison

**Input**:
A body of text supplied for one side of a **Comparison**.
_Avoid_: document, file

**Format**:
A selected language or notation associated with an **Input** to guide its syntax coloring.
_Avoid_: file type

**Comparison**:
The evaluation of two **Inputs** to identify textual differences.
_Avoid_: merge, semantic comparison

**Diff**:
The presentation of the differences found by a **Comparison**.
_Avoid_: patch (unless referring specifically to copied unified diff text)
