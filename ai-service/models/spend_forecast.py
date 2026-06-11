import numpy as np
from sklearn.linear_model import LinearRegression

def predict_category_spend(history_list: list) -> float:
    """
    Fits a linear regression model to predict the next value in the history sequence.
    """
    try:
        if not history_list or len(history_list) < 2:
            return 50000.0 # base default forecast if insufficient history

        # Prepare dimensions
        X = np.array(range(len(history_list))).reshape(-1, 1)
        y = np.array(history_list)

        # Initialize and fit model
        model = LinearRegression()
        model.fit(X, y)

        # Predict next step
        next_step = np.array([[len(history_list)]])
        prediction = model.predict(next_step)[0]

        # Prevent negative spend prediction
        return float(max(5000.0, round(prediction, 2)))
    except Exception as e:
        print(f"Error executing spend regression: {e}")
        # Simplistic numerical fallback
        return float(history_list[-1] * 1.05) if history_list else 50000.0
