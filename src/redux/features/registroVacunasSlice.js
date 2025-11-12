import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

import { apiUrl } from "../apiUrl";

export const getRegistrosVacunasByPersonId = createAsyncThunk(
  "registroVacunas/getByPersonId",
  async (personId, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${apiUrl}/api/v1/registros-vacunas/person/${personId}`
      );
      return response.data.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue(error.message);
    }
  }
);

export const createRegistroVacuna = createAsyncThunk(
  "registroVacunas/create",
  async (registroVacuna, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${apiUrl}/api/v1/registros-vacunas`,
        registroVacuna
      );
      return response.data.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue(error.message);
    }
  }
);

const registroVacunasSlice = createSlice({
  name: "registroVacunas",
  initialState: {
    data: [],
    isLoading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getRegistrosVacunasByPersonId.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getRegistrosVacunasByPersonId.fulfilled, (state, action) => {
        state.isLoading = false;
        state.data = action.payload;
      })
      .addCase(getRegistrosVacunasByPersonId.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || {
          message: "Fallo al cargar registros de vacunas",
        };
        state.data = [];
      });
  },
});

export default registroVacunasSlice.reducer;
